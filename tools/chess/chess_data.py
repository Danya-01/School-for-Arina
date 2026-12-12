import json,chess
def fen(white,black,turn='w'):
    b=chess.Board(None)
    for s in white.split():b.set_piece_at(chess.parse_square(s[1:]),chess.Piece.from_symbol(s[0].upper()))
    for s in black.split():b.set_piece_at(chess.parse_square(s[1:]),chess.Piece.from_symbol(s[0].lower()))
    b.turn=chess.WHITE if turn=='w' else chess.BLACK
    return b.fen()
def board_noking(white,black):
    b=chess.Board(None)
    for s in white.split():b.set_piece_at(chess.parse_square(s[1:]),chess.Piece.from_symbol(s[0].upper()))
    for s in black.split():b.set_piece_at(chess.parse_square(s[1:]),chess.Piece.from_symbol(s[0].lower()))
    return b
OUT={}
# ---------- блок 2: хто кого атакує (без королів, перевірка атак) ----------
ATT=[]
for q,w,bl,mode in [
 ("На кого нападає білий кінь? Знайди всі чорні фігури під ударом.","Nd4","Rb5 Pe6 Bd6 Qg4","w"),
 ("На кого нападає біла тура?","Re1","Qe7 Na1 Bh4 Pg2","w"),
 ("На кого нападає білий слон?","Bc4","Pf7 Na6 Re2 Qc7","w"),
 ("Хто нападає на білого ферзя? Знайди всіх!","Qd5","Nf6 Pe6 Bb7 Ra8 Rh1","b")]:
    b=board_noking(w,bl)
    if mode=="w":
        sq=chess.parse_square(w.split()[0][1:]);ok=[chess.square_name(s) for s in b.attacks(sq) if b.piece_at(s) and b.piece_at(s).color==chess.BLACK]
    else:
        sq=chess.parse_square(w.split()[0][1:]);ok=[chess.square_name(s) for s in b.attackers(chess.BLACK,sq)]
    ATT.append({"q":q,"fen":b.board_fen(),"ok":sorted(ok)})
OUT['att']=ATT
# ---------- ходові задачі ----------
def check_goal(fen_,goal,extra=None):
    b=chess.Board(fen_);assert b.is_valid(),(fen_,b.status())
    good=[]
    for m in b.legal_moves:
        bb=b.copy();cap=bb.is_capture(m);piece=bb.piece_at(m.from_square);bb.push(m)
        recap=any(x.to_square==m.to_square for x in bb.legal_moves)
        g=False
        if goal=='capfree':g=cap and not recap
        elif goal=='rescue':g=chess.square_name(m.from_square)==extra and not recap
        elif goal=='mate':g=bb.is_checkmate()
        elif goal=='king':g=piece.piece_type==chess.KING
        elif goal=='block':g=piece.piece_type!=chess.KING and not cap
        elif goal=='capture':g=cap
        elif goal=='any':g=True
        if g:good.append(m.uci())
    return good
TASKS={}
def T(name,items):
    TASKS[name]=[]
    for it in items:
        f=it['fen'];g=it['goal'];good=check_goal(f,g,it.get('piece'))
        assert good,("no solution",name,it)
        if g in('king','block','capture'):assert chess.Board(f).is_check(),("not in check",it)
        it['n']=len(good);TASKS[name].append(it)
T('cap',[
 {"fen":fen("Kg1 Re1","Kg8 Ne5 Pa6"),"goal":"capfree"},
 {"fen":fen("Kg1 Bc4","Kh8 Rf7 Pb5 Pa6"),"goal":"capfree"},
 {"fen":fen("Kg1 Nf3","Kg8 Pe5 Pd6 Bg5"),"goal":"capfree"},
 {"fen":fen("Kg1 Qd1","Kg8 Rd7 Na4 Pb5"),"goal":"capfree"},
 {"fen":fen("Kg1 Pe4","Kg8 Nd5 Bf5 Pg6"),"goal":"capfree"}])
T('rescue',[
 {"fen":fen("Kg1 Nd4","Kg8 Pe5"),"goal":"rescue","piece":"d4"},
 {"fen":fen("Kg1 Qd1","Kg8 Nc3"),"goal":"rescue","piece":"d1"},
 {"fen":fen("Kg1 Rb5","Kg8 Bd7"),"goal":"rescue","piece":"b5"},
 {"fen":fen("Kg1 Bc4","Kg8 Pd5"),"goal":"rescue","piece":"c4"}])
T('exam2',[
 {"fen":fen("Kg1 Ra1 Pf2 Pg2 Ph2","Kg8 Na6 Pf7 Pg7 Ph7"),"goal":"capfree"},
 {"fen":fen("Kg1 Nc3","Kg8 Pb4"),"goal":"rescue","piece":"c3"},
 {"fen":fen("Kg1 Qh5","Kg8 Pf7 Pg7 Ph7 Bc5"),"goal":"capfree"},
 {"fen":fen("Kg1 Re4","Kg8 Pd5"),"goal":"rescue","piece":"e4"}])
T('check1',[
 {"fen":fen("Ke1","Kg8 Re8"),"goal":"king"},
 {"fen":fen("Kg1 Bc1 Pg2 Ph2","Kg8 Qa7"),"goal":"block"},
 {"fen":fen("Kg1 Pg2 Ph2","Kg8 Nf3"),"goal":"capture"},
 {"fen":fen("Kg1 Ra1 Pf2 Pg2 Ph2","Kg8 Re1"),"goal":"capture"},
 {"fen":fen("Ke2 Nc3","Ke8 Rb2"),"goal":"any"}])
T('mate1',[
 {"fen":fen("Kg1 Ra1 Pf2 Pg2 Ph2","Kg8 Pf7 Pg7 Ph7"),"goal":"mate"},
 {"fen":fen("Kg6 Qb7","Kh8"),"goal":"mate"},
 {"fen":fen("Kc1 Ra7 Rb1","Kh8"),"goal":"mate"},
 {"fen":fen("Kf6 Ra1","Kf8"),"goal":"mate"}])
# чи це шах / мат — показові позиції
SHOW=[]
for f,ans in [(fen("Kg1 Ra8","Kg8 Pf7 Pg7 Ph7",'b'),"mate"),(fen("Kg1 Ra8","Kg8 Pg7 Ph7",'b'),"check"),(fen("Kg6 Qg7","Kh8",'b'),"mate"),(fen("Kc6 Qb5","Ka8",'b'),"none")]:
    b=chess.Board(f);r="mate" if b.is_checkmate() else "check" if b.is_check() else "none";assert r==ans,(f,r)
    SHOW.append({"fen":f,"a":ans})
OUT['show']=SHOW
# ---------- Lichess ----------
d=json.load(open('/home/claude/ext/gambitik/kb/puzzles-starter.json'))
def lich(theme,n,skip=0,maxlen=2):
    ps=sorted([p for p in d if theme in p['themes'].split() and len(p['moves'].split())==maxlen],key=lambda p:p['rating'])
    out=[]
    for p in ps[skip:skip+n]:
        b=chess.Board(p['fen']);mv=p['moves'].split();b.push_uci(mv[0])
        f=b.fen();goal='mate' if theme=='mateIn1' else 'sol'
        sol=mv[1];bb=b.copy();bb.push_uci(sol)
        if goal=='mate':assert bb.is_checkmate()
        out.append({"fen":f,"pre":mv[0],"goal":goal,"sol":sol,"id":p['id'],"r":p['rating']})
    return out
TASKS['lich_m1a']=lich('mateIn1',8)
TASKS['lich_m1b']=lich('mateIn1',6,8)
TASKS['lich_hang']=lich('hangingPiece',3)
for k,v in TASKS.items():print(k,len(v),[x.get('n',x.get('r')) for x in v])
OUT['tasks']=TASKS
print(ATT)
open('/home/claude/work/chess_data.json','w').write(json.dumps(OUT,ensure_ascii=False))
