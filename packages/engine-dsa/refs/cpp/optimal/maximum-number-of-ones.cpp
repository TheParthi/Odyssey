int solve(int width, int height, int side, int maxOnes) {
    vector<int> counts(side * side, 0);
    for (int r = 0; r < height; r++)
        for (int c = 0; c < width; c++) counts[(r % side) * side + (c % side)]++;
    sort(counts.rbegin(), counts.rend());
    int total = 0;
    for (int k = 0; k < maxOnes; k++) total += counts[k];
    return total;
}
