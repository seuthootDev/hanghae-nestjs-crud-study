import {
  ExecutionContext,
  INestApplication,
  NotFoundException,
} from '@nestjs/common';
import { Test } from '@nestjs/testing';
import * as request from 'supertest';
import { App } from 'supertest/types';
import { BoardController } from './board.controller';
import { BoardService } from './board.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

/**
 * 컨트롤러에서 던진 예외가 Nest 기본 예외 필터를 거쳐
 * 실제로 어떤 HTTP 상태 코드로 응답되는지 확인한다. (DB 연결 없이 서비스는 mock)
 */
describe('BoardController (HTTP status)', () => {
  const boardId = '507f1f77bcf86cd799439011';
  let app: INestApplication<App>;
  const boardService = {
    findOne: jest.fn(),
    updateBoard: jest.fn(),
    deleteBoard: jest.fn(),
  };

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [BoardController],
      providers: [{ provide: BoardService, useValue: boardService }],
    })
      .overrideGuard(JwtAuthGuard)
      .useValue({
        canActivate: (ctx: ExecutionContext) => {
          ctx.switchToHttp().getRequest().user = { _id: 'user-1' };
          return true;
        },
      })
      .compile();

    app = moduleRef.createNestApplication();
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(() => {
    jest.resetAllMocks();
  });

  it('GET /boards/:id - 게시글이 없으면 404', async () => {
    boardService.findOne.mockResolvedValue(null);

    const res = await request(app.getHttpServer())
      .get(`/boards/${boardId}`)
      .expect(404);
    expect(res.body.message).toBe('게시글을 찾을 수 없습니다.');
  });

  it('PATCH /boards/:id - 비밀번호가 없으면 400', async () => {
    const res = await request(app.getHttpServer())
      .patch(`/boards/${boardId}`)
      .send({ title: '새 제목' })
      .expect(400);
    expect(res.body.message).toBe('비밀번호는 필수입니다.');
    expect(boardService.updateBoard).not.toHaveBeenCalled();
  });

  it('PATCH /boards/:id - 서비스의 NotFoundException은 404', async () => {
    boardService.updateBoard.mockRejectedValue(
      new NotFoundException('게시글을 찾을 수 없습니다.'),
    );

    await request(app.getHttpServer())
      .patch(`/boards/${boardId}`)
      .send({ title: '새 제목', password: '1234' })
      .expect(404);
  });

  it('DELETE /boards/:id - 비밀번호가 없으면 400', async () => {
    const res = await request(app.getHttpServer())
      .delete(`/boards/${boardId}`)
      .send({})
      .expect(400);
    expect(res.body.message).toBe('비밀번호는 필수입니다.');
    expect(boardService.deleteBoard).not.toHaveBeenCalled();
  });

  it('일반 Error는 500으로 응답된다 (참고용: 수정 전 동작)', async () => {
    boardService.findOne.mockRejectedValue(
      new Error('게시글을 찾을 수 없습니다.'),
    );

    const res = await request(app.getHttpServer())
      .get(`/boards/${boardId}`)
      .expect(500);
    expect(res.body).toEqual({
      statusCode: 500,
      message: 'Internal server error',
    });
  });
});
