bool solve(vector<string>& dict) {
    for (size_t a = 0; a < dict.size(); a++) {
        for (size_t b = a + 1; b < dict.size(); b++) {
            int diff = 0;
            for (size_t j = 0; j < dict[a].size(); j++) {
                if (dict[a][j] != dict[b][j]) {
                    diff++;
                }
            }
            if (diff == 1) {
                return true;
            }
        }
    }
    return false;
}
