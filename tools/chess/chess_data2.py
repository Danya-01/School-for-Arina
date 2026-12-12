"""Дані для шахових блоків 4–6. Кожна позиція перевіряється python-chess;
для кожної задачі зберігається список правильних ходів (ok), щоб сайт лише звіряв хід."""
import json,chess
from chess_data_helpers import fen
OUT=json.load(open('/home/claude/work/chess_data.json'))
VAL={chess.PAWN:1,chess.KNIGHT:3,chess.BISHOP:3,chess.ROOK:5,chess.QUEEN:9,chess.KING:100}
CENTER={'w':{chess.D4,chess.E4},'b':{chess.D5,chess.E5}}

def safe(bb,sq):
    """фігура на sq (щойно походила) не висить: її не б'ють або б'ють, але вона захищена й не дешевшою фігурою"""
    me=bb.piece_at(sq).color;att=bb.attackers(not me,sq)
    if not att:return True
    if any(VAL[bb.piece_at(a).piece_type]<VAL[bb.piece_at(sq).piece_type] for a in att):return False
    return bool(bb.attackers(me,sq))

def forks(bb,sq):
    """скільки цінних цілей атакує фігура на sq (король або фігура ≥3, або фігура дорожча за нападника)"""
    p=bb.piece_at(sq);n=0
    for t in bb.attacks(sq):
        q=bb.piece_at(t)
        if q and q.color!=p.color and (q.piece_type==chess.KING or VAL[q.piece_type]>=3 and VAL[q.piece_type]>=VAL[p.piece_type] or not bb.attackers(q.color,t) and VAL[q.piece_type]>=3):n+=1
    return n

def oppmate1(bb):
    for m in bb.legal_moves:
        bb.push(m);mt=bb.is_checkmate();bb.pop()
        if mt:return True
    return False

def good_moves(f,goal,it):
    b=chess.Board(f);assert b.is_valid(),(f,b.status());side='w' if b.turn else 'b';ok=[]
    for m in b.legal_moves:
        p=b.piece_at(m.from_square);bb=b.copy();bb.push(m);g=False
        if goal=='promo':g=m.promotion==chess.QUEEN and safe(bb,m.to_square)
        elif goal=='castle':g=b.is_castling(m) and (it.get('side') is None or (it['side']=='k')==b.is_kingside_castling(m))
        elif goal=='ep':g=b.is_en_passant(m)
        elif goal=='mate':g=bb.is_checkmate()
        elif goal=='center':g=p.piece_type==chess.PAWN and m.to_square in CENTER[side] and safe(bb,m.to_square)
        elif goal=='develop':g=p.piece_type in(chess.KNIGHT,chess.BISHOP) and chess.square_rank(m.from_square)==(0 if side=='w' else 7) and safe(bb,m.to_square) and not(p.piece_type==chess.KNIGHT and chess.square_file(m.to_square) in(0,7))
        elif goal=='stopmate':g=not oppmate1(bb) and safe(bb,m.to_square)
        elif goal=='fork':g=forks(bb,m.to_square)>=2 and safe(bb,m.to_square)
        elif goal=='capfree':g=b.is_capture(m) and not any(x.to_square==m.to_square for x in bb.legal_moves)
        if g:ok.append(m.uci()[:4])
    assert ok,("no solution",goal,f)
    return sorted(set(ok))

T=OUT['tasks']
def S(name,items):
    T[name]=[]
    for it in items:
        it['ok']=good_moves(it['fen'],it['goal'],it)
        if it['goal']=='mate':
            b=chess.Board(it['fen'])
            st=[m.uci()[:4] for m in b.legal_moves if (lambda bb:(bb.push(m),bb.is_stalemate())[1])(b.copy())]
            it['stale']=len(st)
        T[name].append(it)

def pre(f,mv):
    b=chess.Board(f);b.push_uci(mv);return b.fen()

# ---------- блок 4: особливі ходи ----------
S('promo',[
 {"fen":fen("Kc3 Pd7","Kg5"),"goal":"promo"},
 {"fen":fen("Kg1 Pb7","Kg8 Rc8"),"goal":"promo"},          # c8 під ударом — краще взяти b7xc8 або a8? перевіряє safe
 {"fen":fen("Kg1 Pg7","Ke7 Nf4"),"goal":"promo"}])
S('castle',[
 {"fen":fen("Ke1 Rh1 Ra1 Pf2 Pg2 Ph2 Pa2 Pb2 Pc2","Kg8 Pg7",'w').replace(' - -',' KQ -'),"goal":"castle"},
 {"fen":fen("Ke1 Ra1 Pa2 Pb2 Pc2 Bf1 Ng1 Rh1","Kg8 Pg7").replace(' - -',' KQ -'),"goal":"castle"},
 {"fen":fen("Ke1 Ra1 Rh1 Nb1 Pd2 Pe2 Pf2","Kg8 Bc5").replace(' - -',' KQ -'),"goal":"castle"}])
S('ep',[
 {"fen":pre(fen("Kg1 Pe5","Kg8 Pd7",'b'),"d7d5"),"pre":"d7d5","goal":"ep"},
 {"fen":pre(fen("Kg1 Pb5 Pg2","Kg8 Pc7 Ph7",'b'),"c7c5"),"pre":"c7c5","goal":"ep"}])
S('mate_ns',[
 {"fen":fen("Kc6 Qb5","Ka8"),"goal":"mate"},
 {"fen":fen("Kb6 Qc5","Ka8"),"goal":"mate"},
 {"fen":fen("Kg6 Qf1","Kh8"),"goal":"mate"},
 {"fen":fen("Kf6 Qc7","Ke8"),"goal":"mate"}])
S('exam4',[
 {"fen":fen("Kg1 Pa7","Kc5"),"goal":"promo"},
 {"fen":fen("Ke1 Rh1 Pf2 Pg2 Ph2","Kg8 Pg7").replace(' - -',' K -'),"goal":"castle"},
 {"fen":pre(fen("Kg1 Pf5","Kg8 Pe7",'b'),"e7e5"),"pre":"e7e5","goal":"ep"},
 {"fen":fen("Kf7 Qa4","Kh8"),"goal":"mate"}])
for it in T['mate_ns']+[x for x in T['exam4'] if x['goal']=='mate']:assert it['stale']>0,it   # є пастка-пат
# показові позиції
SH={}
def show(name,f,ans):
    b=chess.Board(f);assert b.is_valid() or b.status()==chess.STATUS_VALID,(f,b.status())
    if ans in('mate','stale','check','none'):
        r='mate' if b.is_checkmate() else 'stale' if b.is_stalemate() else 'check' if b.is_check() else 'none';assert r==ans,(name,r)
    if ans in('cy','cn'):
        can=any(b.is_castling(m) for m in b.legal_moves);assert can==(ans=='cy'),(name,can)
    SH[name]={"fen":f}
show('st1',fen("Kc6 Qb6","Ka8",'b'),'stale')
show('st2',fen("Kc6 Qb7","Ka8",'b'),'mate')
show('st3',fen("Kf7 Qg6","Kh8",'b'),'stale')
show('st4',fen("Kc6 Qa6","Ka8",'b'),'check')
show('cc_check',fen("Ke1 Rh1 Pf2 Pg2 Ph2","Kg8 Re8").replace(' - -',' K -'),'cn')
show("cc_attack",fen("Ke1 Rh1 Pf2 Pg2 Ph2","Kg8 Bc4").replace(' - -',' K -'),'cn')
show('cc_block',fen("Ke1 Rh1 Ng1 Pf2 Pg2 Ph2","Kg8").replace(' - -',' K -'),'cn')
show('cc_ok',fen("Ke1 Rh1 Pf2 Pg2 Ph2","Kg8 Ra8").replace(' - -',' K -'),'cy')
show('two_kings',fen("Ke1","Ke8"),'none')
OUT['sh']=SH

# ---------- блок 5: як грати партію ----------
START=chess.STARTING_FEN
S('center',[
 {"fen":START,"goal":"center"},
 {"fen":pre(START,"e2e4"),"pre":"e2e4","goal":"center"},
 {"fen":pre(pre(START,"e2e4"),"e7e5"),"pre":"e7e5","goal":"develop"}])
S('develop',[
 {"fen":pre(pre(pre(START,"e2e4"),"e7e5"),"g1f3"),"pre":"g1f3","goal":"develop"},
 {"fen":pre(pre(pre(pre(START,"d2d4"),"d7d5"),"c1f4"),"g8f6"),"pre":"g8f6","goal":"develop"},
 {"fen":pre(pre(pre(pre(pre(START,"e2e4"),"e7e5"),"g1f3"),"b8c6"),"f1c4"),"pre":"f1c4","goal":"develop"}])
def line(moves):
    b=chess.Board()
    for m in moves.split():b.push_uci(m)
    return b.fen()
S('scholar',[
 {"fen":line("e2e4 e7e5 d1h5 b8c6 f1c4"),"pre":"f1c4","goal":"stopmate"},
 {"fen":line("e2e4 e7e5 f1c4 b8c6 d1f3"),"pre":"d1f3","goal":"stopmate"},
 {"fen":line("e2e4 e7e5 d1h5 g8f6"),"pre":"g8f6","goal":"capfree"}])  # чорні помилились — забери пішака з шахом? перевірка нижче
assert 'h5e5' in T['scholar'][2]['ok'] or 'h5f7' in T['scholar'][2]['ok'],T['scholar'][2]
S('fork',[
 {"fen":fen("Kg1 Nd5 Pg2 Ph2","Kg8 Qe8 Pf7 Ph7",'w'),"goal":"fork"},
 {"fen":fen("Kg1 Nc5 Pg2 Ph2","Kh7 Rb8 Rf8 Pg7 Ph6",'w'),"goal":"fork"},
 {"fen":fen("Kg1 Qd1 Pg2 Ph2","Kh8 Ra5 Pg7 Pf7",'w'),"goal":"fork"},
 {"fen":fen("Kg1 Pd4 Pe4 Pg2","Kg8 Nc6 Be6 Pg7",'w'),"goal":"fork"}])
# ---------- Lichess: послідовності ходів (line) ----------
d=json.load(open('/home/claude/ext/gambitik/kb/puzzles-starter.json'))
usedids={x.get('id') for v in T.values() for x in v if x.get('id')}
def lines(theme,n,ln,skip=0,excl=()):
    ps=sorted([p for p in d if theme in p['themes'].split() and len(p['moves'].split())==ln and p['id'] not in usedids and not any(e in p['themes'].split() for e in excl)],key=lambda p:p['rating'])
    out=[]
    for p in ps[skip:]:
        if len(out)>=n:break
        mv=p['moves'].split();b=chess.Board(p['fen']);b.push_uci(mv[0]);f=b.fen();bb=b.copy()
        for m in mv[1:]:bb.push_uci(m)
        if theme.startswith('mateIn'):assert bb.is_checkmate()
        out.append({"fen":f,"pre":mv[0],"goal":"line","line":[m[:4] for m in mv[1:]],"promo":[m[4:] for m in mv[1:]],"mate":bb.is_checkmate(),"id":p['id'],"r":p['rating']});usedids.add(p['id'])
    assert len(out)==n,(theme,len(out))
    return out
T['lich_fork']=lines('fork',4,4)
T['lich_promo']=lines('promotion',3,4)
T['lich_m2']=lines('mateIn2',6,4)
T['exam5']=[T['fork'][1],T['center'][1],T['scholar'][1]]+lines('hangingPiece',2,4)
# ---------- блок 6: ендшпіль проти бота ----------
PLAY={
 'rooks':{"fen":fen("Kh1 Ra1 Rb1","Ke5"),"max":25},
 'queen':{"fen":fen("Ke1 Qd1","Ke5"),"max":35}}
for k,v in PLAY.items():assert chess.Board(v['fen']).is_valid()
OUT['play']=PLAY
for k in ['promo','castle','ep','mate_ns','exam4','center','develop','scholar','fork','lich_fork','lich_promo','lich_m2','exam5']:
    print(k,len(T[k]),[(x['goal'],len(x.get('ok',x.get('line',[])))) for x in T[k]])
json.dump(OUT,open('/home/claude/work/chess_data_all.json','w'),ensure_ascii=False)
