import java.util.*;

class Solution {
    public int solve(int[] secret, int target) {
        int i = 0;
        int v = get(secret, 0);
        while (v < target) {
            i++;
            v = get(secret, i);
        }
        if (v == target) {
            return i;
        }
        return -1;
    }

    private int get(int[] secret, int k) {
        if (k >= secret.length) {
            return 2147483647;
        }
        return secret[k];
    }
}
