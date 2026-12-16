static int readerGet(const vector<int>& secret, int k) {
    if (k >= (int) secret.size()) {
        return 2147483647;
    }
    return secret[k];
}

int solve(vector<int>& secret, int target) {
    int i = 0;
    int v = readerGet(secret, 0);
    while (v < target) {
        i++;
        v = readerGet(secret, i);
    }
    if (v == target) {
        return i;
    }
    return -1;
}
