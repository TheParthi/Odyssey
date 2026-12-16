import java.util.*;

class Solution {
    public int solve(int[][] matrix) {
        List<Integer> flat = new ArrayList<>();
        for (int[] row : matrix) for (int x : row) flat.add(x);
        int total = 0;
        for (int k = 0; k < flat.size(); k++) total += flat.get(k);
        return total;
    }
}
