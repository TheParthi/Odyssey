struct Pt { int x; int y; };

Pt moved(const Pt& q, int dx, int dy) {
    return Pt{q.x + dx, q.y + dy};
}

vector<int> solve(int px, int py, int changeX, int changeY) {
    Pt p{px, py};
    Pt result = moved(p, changeX, changeY);
    p.x = result.x;
    p.y = result.y;
    return {p.x, p.y};
}
