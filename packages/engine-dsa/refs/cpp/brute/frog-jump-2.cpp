int worstJump(const vector<int>& h, int i) {
    if (i == 0) return 0;
    int one = max(worstJump(h, i - 1), abs(h[i] - h[i - 1]));
    if (i == 1) return one;
    int two = max(worstJump(h, i - 2), abs(h[i] - h[i - 2]));
    return min(one, two);
}

int solve(vector<int>& h) {
    return worstJump(h, (int) h.size() - 1);
}
