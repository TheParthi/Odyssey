class Solution {
    private int[] arr;

    public int solve(int[] arr) {
        this.arr = arr;
        long total = 0;
        for (int x : arr) total += x;
        return (int) ((total + edge(0, arr.length - 1)) / 2);
    }

    private long edge(int l, int r) {
        if (l > r) return 0;
        long takeLeft = arr[l] - edge(l + 1, r);
        long takeRight = arr[r] - edge(l, r - 1);
        return Math.max(takeLeft, takeRight);
    }
}
