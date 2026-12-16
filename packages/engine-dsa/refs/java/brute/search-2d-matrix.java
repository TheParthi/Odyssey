import java.util.*;

class Solution {
    public boolean solve(int[][] mat, int target) {
        for (int[] row : mat)
            for (int x : row)
                if (x == target) return true;
        return false;
    }
}
