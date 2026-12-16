import java.util.*;

class Solution {
    public boolean solve(int[][] matrix, int x) {
        Set<Integer> seen = new HashSet<>();
        for (int[] row : matrix)
            for (int v : row) seen.add(v);
        return seen.contains(x);
    }
}
