import java.util.*;

class Solution {
    private int[] nums;
    private List<String> perms;

    private void build(boolean[] used, StringBuilder cur, int depth) {
        if (depth == nums.length) { perms.add(cur.toString()); return; }
        for (int k = 0; k < nums.length; k++) {
            if (used[k]) continue;
            used[k] = true;
            int len = cur.length();
            cur.append(nums[k]);
            build(used, cur, depth + 1);
            cur.setLength(len);
            used[k] = false;
        }
    }

    public int[] solve(int[] nums) {
        this.nums = nums;
        perms = new ArrayList<>();
        build(new boolean[nums.length], new StringBuilder(), 0);
        Collections.sort(perms);
        StringBuilder me = new StringBuilder();
        for (int x : nums) me.append(x);
        String next = perms.get(0);
        for (String p : perms) if (p.compareTo(me.toString()) > 0) { next = p; break; }
        int[] out = new int[next.length()];
        for (int i = 0; i < out.length; i++) out[i] = next.charAt(i) - '0';
        return out;
    }
}
