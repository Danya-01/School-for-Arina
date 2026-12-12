import chess
def fen(white,black,turn='w'):
    b=chess.Board(None)
    for s in white.split():b.set_piece_at(chess.parse_square(s[1:]),chess.Piece.from_symbol(s[0].upper()))
    for s in black.split():b.set_piece_at(chess.parse_square(s[1:]),chess.Piece.from_symbol(s[0].lower()))
    b.turn=chess.WHITE if turn=='w' else chess.BLACK
    return b.fen()
