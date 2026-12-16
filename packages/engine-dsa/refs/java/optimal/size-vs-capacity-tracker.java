class Solution {
    public String[] solve(int[] nums) {
        String[] lines = new String[nums.length];
        int size = 0, cap = 0;
        for (int k = 0; k < nums.length; k++) {
            size++;
            if (size > cap) cap = cap == 0 ? 1 : cap * 2;
            lines[k] = size + " " + cap;
        }
        return lines;
    }
}
