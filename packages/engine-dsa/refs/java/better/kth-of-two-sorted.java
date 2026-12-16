import java.util.*;

class Solution {
    public int solve(int[] a, int[] b, int k) {
        int i = 0, j = 0, value = -1;
        for (int count = 0; count < k; count++) {
            if (j >= b.length || (i < a.length && a[i] <= b[j])) value = a[i++];
            else value = b[j++];
        }
        return value;
    }
}
