static bool canWinFlip(const string& board) {
    for (size_t i = 0; i + 1 < board.size(); i++) {
        if (board[i] == '+' && board[i + 1] == '+') {
            string next = board.substr(0, i) + "--" + board.substr(i + 2);
            if (!canWinFlip(next)) return true;
        }
    }
    return false;
}

bool solve(string& s) {
    return canWinFlip(s);
}
