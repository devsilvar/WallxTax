import { describe, expect, it } from 'vitest';
import { AxiosError, AxiosHeaders } from 'axios';
import { getErrorMessage } from '@/lib/axios.ts';

function makeAxiosError(status: number, data: unknown) {
  return new AxiosError(
    `Request failed with status code ${status}`,
    'ERR_BAD_REQUEST',
    undefined,
    {},
    {
      status,
      statusText: 'Bad Request',
      headers: new AxiosHeaders(),
      config: { headers: new AxiosHeaders() },
      data,
    } as any,
  );
}

describe('getErrorMessage', () => {
  it('surfaces Zod field validation messages from error.details[] instead of opaque Invalid input data', () => {
    const err = makeAxiosError(400, {
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Invalid input data',
        details: [
          { field: 'attributes.brand', message: 'Brand is required' },
          { field: 'price', message: 'Price must be greater than 0' },
        ],
      },
    });

    expect(getErrorMessage(err)).toBe(
      'Brand is required Price must be greater than 0',
    );
  });

  it('returns clear 413 PAYLOAD_TOO_LARGE server message without masking as generic failure', () => {
    const err = makeAxiosError(413, {
      error: {
        code: 'PAYLOAD_TOO_LARGE',
        message:
          'Request payload exceeds the 10MB limit. Please upload images with the file uploader instead of embedding large data URIs.',
      },
    });

    expect(getErrorMessage(err)).toMatch(/exceeds the 10MB limit/i);
  });
});
