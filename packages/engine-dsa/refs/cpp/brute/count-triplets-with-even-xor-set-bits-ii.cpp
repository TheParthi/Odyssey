int solve(vector<int>& a, vector<int>& b, vector<int>& c) {
    int count = 0;
    for (int x : a) for (int y : b) for (int z : c) {
        unsigned t = x ^ y ^ z;
        int ones = 0;
        while (t) { ones += t & 1; t >>= 1; }
        if (ones % 2 == 0) count++;
    }
    return count;
}
