int solve(vector<string>& image, int x, int y) {
    int rows = (int) image.size();
    int cols = (int) image[0].size();
    int top = rows;
    int bottom = -1;
    int left = cols;
    int right = -1;
    for (int r = 0; r < rows; r++) {
        for (int c = 0; c < cols; c++) {
            if (image[r][c] == '1') {
                top = min(top, r);
                bottom = max(bottom, r);
                left = min(left, c);
                right = max(right, c);
            }
        }
    }
    return (bottom - top + 1) * (right - left + 1);
}
