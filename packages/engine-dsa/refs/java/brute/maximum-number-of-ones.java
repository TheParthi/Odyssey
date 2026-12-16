class Solution {
    public int solve(int width, int height, int side, int maxOnes) {
        int[] counts = new int[side * side];
        int idx = 0;
        for (int a = 0; a < side; a++)
            for (int b = 0; b < side; b++) {
                int cnt = 0;
                for (int r = 0; r < height; r++) for (int c = 0; c < width; c++) if (r % side == a && c % side == b) cnt++;
                counts[idx++] = cnt;
            }
        int total = 0;
        for (int pick = 0; pick < maxOnes; pick++) {
            int best = 0;
            for (int k = 1; k < counts.length; k++) if (counts[k] > counts[best]) best = k;
            total += counts[best];
            counts[best] = -1;
        }
        return total;
    }
}
