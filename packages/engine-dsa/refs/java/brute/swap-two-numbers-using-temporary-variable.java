class Solution {
    public int[] solve(int A, int B) {
        int copyA = A;
        int copyB = B;
        A = copyB;
        B = copyA;
        return new int[] {A, B};
    }
}
