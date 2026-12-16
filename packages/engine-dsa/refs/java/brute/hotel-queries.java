import java.util.*;

class Solution {
    public int[] solve(int[] rooms, int[] groups) {
        int[] free = rooms.clone();
        int[] out = new int[groups.length];
        for (int q = 0; q < groups.length; q++) {
            int g = groups[q], k = 0;
            while (k < free.length && free[k] < g) k++;
            if (k == free.length) out[q] = 0;
            else { free[k] -= g; out[q] = k + 1; }
        }
        return out;
    }
}
