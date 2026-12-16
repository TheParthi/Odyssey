import java.util.*;

class Solution {
    public int solve(int[] arr) {
        int[] a = arr.clone();
        Arrays.sort(a);
        return a[0];
    }
}
