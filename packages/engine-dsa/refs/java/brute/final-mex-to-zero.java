import java.util.*;

class Solution {
    public int[][] solve(int[] nums) {
        List<Integer> arr = new ArrayList<>();
        for (int x : nums) arr.add(x);
        int depth = 1;
        List<int[]> ops = search(arr, depth);
        while (ops == null) {
            depth++;
            ops = search(arr, depth);
        }
        return ops.toArray(new int[0][]);
    }

    private List<int[]> search(List<Integer> arr, int left) {
        int len = arr.size();
        if (left == 1) {
            if (arr.contains(0)) return null;
            List<int[]> one = new ArrayList<>();
            one.add(new int[] {1, len});
            return one;
        }
        for (int l = 1; l < len; l++) {
            for (int r = l + 1; r <= len; r++) {
                int m = len - (r - l);
                if (m < 2) continue;
                List<Integer> seg = arr.subList(l - 1, r);
                int v = 0;
                while (seg.contains(v)) v++;
                List<Integer> next = new ArrayList<>(arr.subList(0, l - 1));
                next.add(v);
                next.addAll(arr.subList(r, len));
                List<int[]> rest = search(next, left - 1);
                if (rest != null) {
                    rest.add(0, new int[] {l, r});
                    return rest;
                }
            }
        }
        return null;
    }
}
