int solve(vector<string>& sentence, int rows, int cols) {
    int count = 0, w = 0;
    for (int r = 0; r < rows; r++) {
        int used = 0;
        while (used + (int)sentence[w].size() <= cols) {
            used += sentence[w].size() + 1;
            w++;
            if (w == (int)sentence.size()) {
                w = 0;
                count++;
            }
        }
    }
    return count;
}
