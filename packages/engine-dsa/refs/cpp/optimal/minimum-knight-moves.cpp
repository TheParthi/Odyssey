static int bestMoves(int a, int b, map<pair<int, int>, int>& memo) {
    a = abs(a); b = abs(b);
    if (a + b == 0) return 0;
    if (a + b == 2) return 2;
    auto key = make_pair(a, b);
    auto it = memo.find(key);
    if (it != memo.end()) return it->second;
    int moves = min(bestMoves(a - 1, b - 2, memo), bestMoves(a - 2, b - 1, memo)) + 1;
    memo[key] = moves;
    return moves;
}

int solve(int x, int y) {
    map<pair<int, int>, int> memo;
    return bestMoves(x, y, memo);
}
