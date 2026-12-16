import java.util.*;

class Solution {
    public int solve(int[] arr) {
        int n = arr.length;
        int i = 1;
        int cmp = Integer.compare(arr[1], arr[0]);
        while (cmp == 0 && i < n - 1) {
            i++;
            cmp = Integer.compare(arr[i], arr[0]);
        }
        if (cmp > 0) {
            return i;
        }
        return 0;
    }
}
