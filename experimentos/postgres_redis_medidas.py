"""Quanto um PostgreSQL sozinho aguenta, e quanto custa ler por chave nele e no Redis.
Apaga e recria a tabela `pedido` e a chave `pedido:*`: use um banco e um Redis vazios, só para isso.
  D="dbname=exp" R="redis://localhost:6379" python postgres_redis_medidas.py
"""
import json, os, statistics, threading, time
import psycopg, redis

D, R = os.environ["D"], os.environ["R"]
CLIENTES, SEGUNDOS, N = 8, 5, 100_000

with psycopg.connect(D, autocommit=True) as c:
    print("fsync", c.execute("SHOW fsync").fetchone()[0], "| synchronous_commit", c.execute("SHOW synchronous_commit").fetchone()[0])
    c.execute("DROP TABLE IF EXISTS pedido")
    c.execute("CREATE TABLE pedido (id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, cliente int NOT NULL, total numeric(10,2) NOT NULL CHECK (total > 0))")
    c.execute("INSERT INTO pedido (cliente, total) SELECT i %% 1000, 10 + i %% 90 FROM generate_series(1, %s) i", (N,))
    c.execute("VACUUM ANALYZE pedido")

# Leitura por chave, uma de cada vez, na mesma máquina.
r = redis.Redis.from_url(R)
with r.pipeline() as p:
    for i in range(1, N + 1):
        p.set(f"pedido:{i}", json.dumps({"id": i, "cliente": i % 1000, "total": str(10 + i % 90)}))
    p.execute()

def mediana(ler):
    tempos = []
    for i in range(20_000):
        antes = time.perf_counter()
        ler(i * 7919 % N + 1)
        tempos.append(time.perf_counter() - antes)
    return statistics.median(tempos) * 1000

with psycopg.connect(D, autocommit=True) as c:
    print(f"ler por chave, PostgreSQL {mediana(lambda i: c.execute('SELECT * FROM pedido WHERE id = %s', (i,)).fetchone()):.3f} ms")
print(f"ler por chave, Redis      {mediana(lambda i: json.loads(r.get(f'pedido:{i}'))):.3f} ms")

# Gravação: cada pedido na própria transação, confirmada em disco.
feitos = [0] * CLIENTES
fim = time.perf_counter() + SEGUNDOS
def grava(n):
    with psycopg.connect(D, autocommit=True) as c:
        while time.perf_counter() < fim:
            c.execute("INSERT INTO pedido (cliente, total) VALUES (%s, 50)", (n,))
            feitos[n] += 1
fios = [threading.Thread(target=grava, args=(n,)) for n in range(CLIENTES)]
[f.start() for f in fios]; [f.join() for f in fios]
print(f"pedidos gravados por segundo, {CLIENTES} conexões: {sum(feitos) / SEGUNDOS:.0f}")
