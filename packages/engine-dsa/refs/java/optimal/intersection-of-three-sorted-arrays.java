import java.util.*;

class Solution {
    public int[] solve(int[] arr1, int[] arr2, int[] arr3) {
        List<Integer> out = new ArrayList<>();
        int i = 0, j = 0, k = 0;
        while (i < arr1.length && j < arr2.length && k < arr3.length) {
            int a = arr1[i], b = arr2[j], c = arr3[k];
            if (a == b && b == c) { out.add(a); i++; j++; k++; }
            else {
                int low = Math.min(a, Math.min(b, c));
                if (a == low) i++;
                if (b == low) j++;
                if (c == low) k++;
            }
        }
        int[] r = new int[out.size()];
        for (int t = 0; t < r.length; t++) r[t] = out.get(t);
        return r;
    }
}
