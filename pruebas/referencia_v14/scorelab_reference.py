"""AD ScoreLab: referencia matemática original, datos FICTICIOS.
No es modelo entrenado ni código de producción. Sin dependencias externas.
Ejecutar python 03_scorelab_reference.py para pruebas reproducibles.
"""
from math import exp, lgamma, log, isclose
from typing import Callable

def pois(k: int, mu: float) -> float:
    if k < 0 or mu < 0: raise ValueError("dominio")
    if mu == 0: return float(k == 0)
    return exp(k*log(mu)-mu-lgamma(k+1))

def independent(x: int, y: int, l: float, m: float) -> float:
    return pois(x,l)*pois(y,m)

def dc(x: int, y: int, l: float, m: float, rho: float) -> float:
    tau={(0,0):1-l*m*rho, (0,1):1+l*rho,
         (1,0):1+m*rho,(1,1):1-rho}
    if min(tau.values()) <= 0: raise ValueError("rho inválido")
    return independent(x,y,l,m)*tau.get((x,y),1.0)

def bivariate(x: int, y: int, a: float, b: float, c: float) -> float:
    if min(x,y,a,b,c)<0: raise ValueError("dominio")
    return sum(pois(x-k,a)*pois(y-k,b)*pois(k,c) for k in range(min(x,y)+1))

def nb2(k:int, mu:float, r:float)->float:
    if k<0 or mu<0 or r<=0: raise ValueError("dominio")
    if mu==0: return float(k==0)
    return exp(lgamma(k+r)-lgamma(r)-lgamma(k+1)+r*log(r/(r+mu))+k*log(mu/(r+mu)))

def table(pmf: Callable[[int,int],float], max_goal: int=10):
    mat={(i,j):pmf(i,j) for i in range(max_goal+1) for j in range(max_goal+1)}
    if min(mat.values())<0 or sum(mat.values())>1+1e-10: raise ValueError("masa inválida")
    return mat,max(0.,1-sum(mat.values()))

def adaptive_table(pmf: Callable[[int,int],float], tol=1e-10):
    # Límite de cómputo explícito: no normalizar silenciosamente.
    for max_goal in [10,16,24,32,48,64,96,128]:
        mat,tail=table(pmf,max_goal)
        if tail < tol: return mat,tail
    raise ValueError("cola no acotada con presupuesto de cálculo")

def summary(mat):
    top=sorted(mat.items(),key=lambda item:(-item[1],item[0]))
    # Probabilidades sin renormalizar. La cola debe quedar por debajo de tolerancia.
    return dict(l=sum(v for (i,j),v in mat.items() if i>j),
                e=sum(v for (i,j),v in mat.items() if i==j),
                v=sum(v for (i,j),v in mat.items() if i<j),
                over=sum(v for (i,j),v in mat.items() if i+j>=3),
                under=sum(v for (i,j),v in mat.items() if i+j<=2),
                btts=sum(v for (i,j),v in mat.items() if i>=1 and j>=1),
                top=top[:5],
                masses={k:sum(v for _,v in top[:k]) for k in (1,3,5)})

def run_tests():
    l,m=1.5,.9
    f=lambda x,y: independent(x,y,l,m)
    _,tail=table(f)
    assert isclose(tail,5.552069819e-7,abs_tol=1e-12)
    mat,tail=adaptive_table(f)
    s=summary(mat)
    assert tail<1e-10 and isclose(s['l']+s['e']+s['v'],1,abs_tol=1e-10)
    assert s['top'][0][0]==(1,0)
    assert isclose(s['masses'][1],.136076929934,abs_tol=1e-10)
    assert isclose(s['masses'][3],.360603864325,abs_tol=1e-10)
    assert isclose(s['masses'][5],.543173745320,abs_tol=1e-10)
    assert isclose(s['over'],.430291253342,abs_tol=1e-10)
    assert isclose(s['btts'],.4610181334,abs_tol=1e-10)
    dmat,dtail=adaptive_table(lambda x,y:dc(x,y,l,m,-.1))
    ds=summary(dmat)
    assert ds['top'][0][0]==(1,1) and dtail<1e-10
    for k in range(4):
        assert isclose(sum(p for (i,j),p in dmat.items() if i==k),pois(k,l),abs_tol=1e-10)
    assert isclose(bivariate(1,1,1.3,.7,.2),.122991505782,abs_tol=1e-10)
    assert isclose(nb2(0,1.5,3),.296296296296,abs_tol=1e-10)
    try: dc(0,0,l,m,1)
    except ValueError: pass
    else: raise AssertionError("rho inválido no rechazado")
    print("OK: Poisson, DC, cola, Top-k, 1X2, totales, BTTS, bivariado, NB2")
    print("EJEMPLO FICTICIO:",s)

if __name__=="__main__": run_tests()
