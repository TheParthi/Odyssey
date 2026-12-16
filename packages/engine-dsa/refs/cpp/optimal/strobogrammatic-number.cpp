bool solve(string& num) {
    unordered_map<char, char> turn = {{'0','0'},{'1','1'},{'6','9'},{'8','8'},{'9','6'}};
    int lo = 0, hi = (int)num.size() - 1;
    while (lo <= hi) {
        auto it = turn.find(num[lo]);
        if (it == turn.end() || it->second != num[hi]) return false;
        lo++; hi--;
    }
    return true;
}
