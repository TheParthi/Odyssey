bool solve(string& num) {
    map<char, char> turn{{'0', '0'}, {'1', '1'}, {'6', '9'}, {'8', '8'}, {'9', '6'}};
    string rotated;
    for (int k = (int) num.size() - 1; k >= 0; k--) {
        char d = num[k];
        if (turn.find(d) == turn.end()) return false;
        rotated.push_back(turn[d]);
    }
    return rotated == num;
}
