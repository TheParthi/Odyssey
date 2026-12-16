import java.util.*;

class Solution {
    public int[] solve(int[] nums1, int[] nums2) {
        int[] a = nums1.clone(), b = nums2.clone();
        Arrays.sort(a);
        Arrays.sort(b);
        List<Integer> res = new ArrayList<>();
        int i = 0, j = 0;
        while (i < a.length && j < b.length) {
            if (a[i] < b[j]) i++;
            else if (a[i] > b[j]) j++;
            else {
                if (res.isEmpty() || res.get(res.size() - 1) != a[i]) res.add(a[i]);
                i++;
                j++;
            }
        }
        int[] out = new int[res.size()];
        for (int k = 0; k < out.length; k++) out[k] = res.get(k);
        return out;
    }
}
