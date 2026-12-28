import re,sys
p='index.html'; s=open(p).read(); K=lambda l: re.sub(r'\?v=[\d.]+','',l)
def f(m):
    a,b=m.group(1).split('\n'),m.group(2).split('\n'); A=[K(l) for l in a]; out=list(a)
    for i,l in enumerate(b):
        if K(l) not in A and l.strip():
            prev=next((K(b[t]) for t in range(i-1,-1,-1) if K(b[t]) in [K(o) for o in out]),None); pos=[K(o) for o in out].index(prev)+1 if prev else len(out); out.insert(pos,l)
    return '\n'.join(out)
s=re.sub(r'<<<<<<< [^\n]*\n(.*?)\n=======\n(.*?)\n>>>>>>> [^\n]*',f,s,flags=re.S); open(p,'w').write(s)
