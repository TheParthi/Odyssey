import java.util.*;

class Solution {
    public int[] solve(int[] arr) {
        int[] a = arr.clone();
        double h = a.length / 2.0;
        for (int i = 0; i < a.length; i++) {
            double lim = i < h ? h : a.length;
            for (int j = i + 1; j < lim; j++) {
                if ((i < h && a[j] < a[i]) || (i >= h && a[j] > a[i])) { int t = a[i]; a[i] = a[j]; a[j] = t; }
            }
        }
        return a;
    }
}
