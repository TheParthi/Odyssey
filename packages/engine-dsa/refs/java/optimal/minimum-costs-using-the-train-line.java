class Solution {
    public int[] solve(int[] regular, int[] express, int expressCost) {
        int n = regular.length;
        long reg = 0, exp = expressCost;
        int[] costs = new int[n];
        for (int i = 0; i < n; i++) {
            long nr = Math.min(reg, exp) + regular[i];
            long ne = Math.min(reg + expressCost, exp) + express[i];
            reg = nr; exp = ne;
            costs[i] = (int) Math.min(reg, exp);
        }
        return costs;
    }
}
