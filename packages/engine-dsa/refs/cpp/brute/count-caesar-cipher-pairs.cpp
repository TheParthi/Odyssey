int solve(vector<string>& words) {
    int count = 0;
    for (size_t i = 0; i < words.size(); i++) {
        for (size_t j = i + 1; j < words.size(); j++) {
            int shift = (words[j][0] - words[i][0] + 26) % 26;
            bool same = true;
            for (size_t p = 1; p < words[i].size(); p++) {
                if ((words[j][p] - words[i][p] + 26) % 26 != shift) same = false;
            }
            if (same) count++;
        }
    }
    return count;
}
