import java.util.*;

class Solution {
    public int[][] solve(int[][] heights) {
        int rows = heights.length;
        int cols = heights[0].length;
        int[][] answer = new int[rows][cols];
        for (int r = 0; r < rows; r++) {
            for (int c = 0; c < cols; c++) {
                int h = heights[r][c];
                int block = 0;
                for (int k = c + 1; k < cols; k++) {
                    if (block < h && block < heights[r][k]) answer[r][c]++;
                    block = Math.max(block, heights[r][k]);
                }
                block = 0;
                for (int k = r + 1; k < rows; k++) {
                    if (block < h && block < heights[k][c]) answer[r][c]++;
                    block = Math.max(block, heights[k][c]);
                }
            }
        }
        return answer;
    }
}
