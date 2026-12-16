class Solution {
    public boolean solve(int[][] points) {
        int n = points.length;
        for (int i = 0; i < n; i++) {
            for (int j = i + 1; j < n; j++) {
                for (int k = j + 1; k < n; k++) {
                    long cross = (long) (points[j][0] - points[i][0]) * (points[k][1] - points[i][1])
                            - (long) (points[j][1] - points[i][1]) * (points[k][0] - points[i][0]);
                    if (cross != 0) return false;
                }
            }
        }
        return true;
    }
}
