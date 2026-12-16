class Solution {
    public int[][] solve(int[][] ranges) {
        int n = ranges.length;
        int[] contains = new int[n];
        int[] inside = new int[n];
        for (int i = 0; i < n; i++) {
            for (int j = 0; j < n; j++) {
                if (i != j && ranges[i][0] <= ranges[j][0] && ranges[j][1] <= ranges[i][1]) {
                    contains[i] = 1;
                    inside[j] = 1;
                }
            }
        }
        return new int[][] {contains, inside};
    }
}
