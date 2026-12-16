import java.util.*;

class Solution {
    public int solve(int[][] rooks) {
        int n = rooks.length, moves = 0;
        for (int axis = 0; axis < 2; axis++) {
            boolean[] used = new boolean[n];
            for (int target = 0; target < n; target++) {
                int pick = -1;
                for (int i = 0; i < n; i++)
                    if (!used[i] && (pick == -1 || rooks[i][axis] < rooks[pick][axis])) pick = i;
                used[pick] = true;
                moves += Math.abs(rooks[pick][axis] - target);
            }
        }
        return moves;
    }
}
