import java.util.*;

class Solution {
    public int solve(int[] arr, int k) {
        int missing = 0, i = 0;
        for (int x = 1; ; x++) {
            if (i < arr.length && arr[i] == x) i++;
            else if (++missing == k) return x;
        }
    }
}
