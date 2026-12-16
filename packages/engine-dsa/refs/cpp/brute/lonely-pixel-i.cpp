int solve(vector<string>& picture) {
    int m = picture.size();
    int n = picture[0].size();
    int lonely = 0;
    for (int i = 0; i < m; i++) {
        for (int j = 0; j < n; j++) {
            if (picture[i][j] != 'B') {
                continue;
            }
            int inRow = 0;
            int inCol = 0;
            for (int k = 0; k < n; k++) {
                if (picture[i][k] == 'B') {
                    inRow++;
                }
            }
            for (int k = 0; k < m; k++) {
                if (picture[k][j] == 'B') {
                    inCol++;
                }
            }
            if (inRow == 1 && inCol == 1) {
                lonely++;
            }
        }
    }
    return lonely;
}
