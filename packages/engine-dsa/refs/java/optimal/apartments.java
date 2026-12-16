import java.util.*;

class Solution {
    public int solve(int[] applicants, int[] apartments, int k) {
        int[] a = applicants.clone(), b = apartments.clone();
        Arrays.sort(a);
        Arrays.sort(b);
        int i = 0, j = 0, matched = 0;
        while (i < a.length && j < b.length) {
            if ((long) b[j] < (long) a[i] - k) j++;
            else if ((long) b[j] > (long) a[i] + k) i++;
            else { matched++; i++; j++; }
        }
        return matched;
    }
}
