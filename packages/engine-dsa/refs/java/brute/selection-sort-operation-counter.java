import java.util.*;

class Solution {
    public int[] solve(int[] arr) {
        int[] a = arr.clone();
        int comparisons = 0, swaps = 0;
        for (int i = 0; i < a.length - 1; i++) {
            int minIndex = i;
            for (int j = i + 1; j < a.length; j++) {
                comparisons++;
                if (a[j] < a[minIndex]) minIndex = j;
            }
            if (minIndex != i) {
                int t = a[i]; a[i] = a[minIndex]; a[minIndex] = t;
                swaps++;
            }
        }
        return new int[]{comparisons, swaps};
    }
}
