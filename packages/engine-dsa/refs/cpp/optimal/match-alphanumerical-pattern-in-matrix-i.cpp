static bool fits(vector<vector<int>>& board, vector<string>& pattern, int i, int j) {
    unordered_map<char, int> toDigit;
    unordered_map<int, char> toSym;
    for (size_t x = 0; x < pattern.size(); x++) {
        for (size_t y = 0; y < pattern[0].size(); y++) {
            char p = pattern[x][y];
            int d = board[i + x][j + y];
            if (p <= '9' && p - '0' != d) return false;
            auto a = toDigit.find(p);
            if (a != toDigit.end() && a->second != d) return false;
            auto b = toSym.find(d);
            if (b != toSym.end() && b->second != p) return false;
            toDigit[p] = d;
            toSym[d] = p;
        }
    }
    return true;
}

vector<int> solve(vector<vector<int>>& board, vector<string>& pattern) {
    int r = pattern.size(), c = pattern[0].size();
    for (int i = 0; i + r <= (int)board.size(); i++)
        for (int j = 0; j + c <= (int)board[0].size(); j++)
            if (fits(board, pattern, i, j)) return {i, j};
    return {-1, -1};
}
