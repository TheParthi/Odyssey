class Solution {
    public int[] solve(int[][] matrix) {
        int[] sums = new int[matrix[0].length];
        for (int target = 0; target < matrix[0].length; target++) {
            int total = 0;
            for (int r = 0; r < matrix.length; r++)
                for (int c = 0; c < matrix[r].length; c++)
                    if (c == target) total += matrix[r][c];
            sums[target] = total;
        }
        return sums;
    }
}
