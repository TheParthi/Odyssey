import java.util.*;

class Solution {
    public int[] solve(int[] arr1, int[] arr2, int[] arr3) {
        Map<Integer, Integer> seen = new HashMap<>();
        for (int x : arr1) seen.merge(x, 1, Integer::sum);
        for (int x : arr2) seen.merge(x, 1, Integer::sum);
        for (int x : arr3) seen.merge(x, 1, Integer::sum);
        List<Integer> out = new ArrayList<>();
        for (int x : arr1) {
            if (seen.getOrDefault(x, 0) == 3) out.add(x);
        }
        int[] res = new int[out.size()];
        for (int i = 0; i < res.length; i++) res[i] = out.get(i);
        return res;
    }
}
