"""O mesmo cupom de 10%, direto e "preparado para crescer". Só biblioteca padrão. / The same 10% coupon, direct and "ready to grow"."""
from abc import ABC, abstractmethod
from decimal import Decimal as D
import inspect

# direto / direct
def com_cupom(total, cupom):
    if cupom == "VOLTA10":
        return total * D("0.90")
    return total

# preparado / ready to grow
class Desconto(ABC):
    @abstractmethod
    def aplicar(self, total): ...

class SemDesconto(Desconto):
    def aplicar(self, total):
        return total

class Percentual(Desconto):
    def __init__(self, taxa):
        self.taxa = taxa
    def aplicar(self, total):
        return total * (1 - self.taxa)

class FabricaDeDesconto:
    def __init__(self, registro):
        self.registro = registro
    def criar(self, cupom):
        return self.registro.get(cupom, SemDesconto())

class ServicoDeCupom:
    def __init__(self, fabrica):
        self.fabrica = fabrica
    def calcular(self, total, cupom):
        return self.fabrica.criar(cupom).aplicar(total)

servico = ServicoDeCupom(FabricaDeDesconto({"VOLTA10": Percentual(D("0.10"))}))

def linhas(*partes):
    return sum(1 for p in partes for l in inspect.getsource(p).splitlines() if l.strip())

LOC = {"A": linhas(com_cupom), "B": linhas(Desconto, SemDesconto, Percentual, FabricaDeDesconto, ServicoDeCupom) + 1}
for nome, calcular in (("A", com_cupom), ("B", servico.calcular)):
    print(f"{nome}  VOLTA10 {calcular(D(200), 'VOLTA10'):.2f}  NADA {calcular(D(200), 'NADA'):.2f}  LOC {LOC[nome]}")
