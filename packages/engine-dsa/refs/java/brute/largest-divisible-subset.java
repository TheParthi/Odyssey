import java.util.*;

class Solution {
    private int[] arr;
    private List<Integer> best = new ArrayList<>();

    private void pick(int i, List<Integer> chosen, long last) {
        if (i == arr.length) {
            if (chosen.size() > best.size()) best = chosen;
            return;
        }
        if (arr[i] % last == 0) {
            List<Integer> next = new ArrayList<>(chosen);
            next.add(arr[i]);
            pick(i + 1, next, arr[i]);
        }
        pick(i + 1, chosen, last);
    }

    public int[] solve(int[] nums) {
        int[] a = nums.clone();
        Arrays.sort(a);
        this.arr = a;
        pick(0, new ArrayList<>(), 1);
        int[] out = new int[best.size()];
        for (int k = 0; k < out.length; k++) out[k] = best.get(k);
        return out;
    }
}
