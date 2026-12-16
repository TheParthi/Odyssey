struct Pt { int x, y; };
void movePoint(Pt& q, int dx, int dy) { q.x += dx; q.y += dy; }
vector<int> solve(int px, int py, int changeX, int changeY) {
    Pt p{px, py};
    movePoint(p, changeX, changeY);
    return {p.x, p.y};
}
