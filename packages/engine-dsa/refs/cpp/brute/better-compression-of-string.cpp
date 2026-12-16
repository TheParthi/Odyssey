string solve(string& compressed) {
    string out;
    int n = compressed.size();
    for (char ch = 'a'; ch <= 'z'; ch++) {
        long long total = 0;
        int i = 0;
        while (i < n) {
            char letter = compressed[i];
            int j = i + 1;
            while (j < n && compressed[j] >= '0' && compressed[j] <= '9') {
                j++;
            }
            if (letter == ch) {
                total += stoll(compressed.substr(i + 1, j - i - 1));
            }
            i = j;
        }
        if (total > 0) {
            out += ch;
            out += to_string(total);
        }
    }
    return out;
}
