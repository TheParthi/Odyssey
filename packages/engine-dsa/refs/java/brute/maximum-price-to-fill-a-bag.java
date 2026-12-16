class Solution {
    public double solve(int[][] items, int capacity) {
        boolean[] used = new boolean[items.length];
        long room = capacity;
        double total = 0;
        while (room > 0) {
            int best = -1;
            for (int i = 0; i < items.length; i++)
                if (!used[i] && (best == -1 || (long) items[i][0] * items[best][1] > (long) items[best][0] * items[i][1])) best = i;
            if (best == -1) return -1;
            used[best] = true;
            long take = Math.min(room, items[best][1]);
            total += (double) items[best][0] * take / items[best][1];
            room -= take;
        }
        return total;
    }
}
