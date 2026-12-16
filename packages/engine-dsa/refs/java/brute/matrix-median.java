import java.util.*;

class Solution {
    public int solve(int[][] matrix) {
        int[] all = Arrays.stream(matrix).flatMapToInt(Arrays::stream).toArray();
        Arrays.sort(all);
        return all[all.length / 2];
    }
}
