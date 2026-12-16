int solve(string& first, string& second) {
    vector<int> firstAt(256, -1), lastAt(256, -1);
    for (int i = (int)first.size() - 1; i >= 0; i--) firstAt[(unsigned char)first[i]] = i;
    for (int x = 0; x < (int)second.size(); x++) lastAt[(unsigned char)second[x]] = x;
    int best = INT_MAX, count = 0;
    for (int ch = 0; ch < 256; ch++) {
        if (firstAt[ch] < 0 || lastAt[ch] < 0) continue;
        int diff = firstAt[ch] - lastAt[ch];
        if (diff < best) { best = diff; count = 1; } else if (diff == best) count++;
    }
    return count;
}
