static bool canWinMemo(const string& board, unordered_map<string, bool>& memo) {
    auto it = memo.find(board);
    if (it != memo.end()) return it->second;
    for (size_t i = 0; i + 1 < board.size(); i++) {
        if (board[i] == '+' && board[i + 1] == '+') {
            string next = board.substr(0, i) + "--" + board.substr(i + 2);
            if (!canWinMemo(next, memo)) {
                memo[board] = true;
                return true;
            }
        }
    }
    memo[board] = false;
    return false;
}

bool solve(string& s) {
    unordered_map<string, bool> memo;
    return canWinMemo(s, memo);
}
